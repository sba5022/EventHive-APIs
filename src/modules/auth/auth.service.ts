
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../../config/db";

type UserRole = "attendee" | "organizer";

interface SignupData {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

const signupUser = async (userData: SignupData) => {
  const {
    name,
    email,
    password,
    role = "attendee",
  } = userData;

  
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );

  if (existingUser.rows.length > 0) {
    throw Object.assign(new Error("Email already exists"), {
      statusCode: 409,
    });
  }


  const hashedPassword = await bcrypt.hash(password, 10);

  try {
   
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role]
    );

    return result.rows[0];
  } catch (error: any) {
   
    if (error.code === "23505") {
      throw Object.assign(new Error("Email already exists"), {
        statusCode: 409,
      });
    }

    throw error;
  }
};

const loginUser = async (email: string, password: string) => {
  
  const result = await pool.query(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );

  const user = result.rows[0];

  if (!user) {
    throw Object.assign(
      new Error("Invalid email or password"),
      { statusCode: 401 }
    );
  }

  
  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordMatched) {
    throw Object.assign(
      new Error("Invalid email or password"),
      { statusCode: 401 }
    );
  }

  
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    secret,
    {
      expiresIn: (process.env.JWT_EXPIRES_IN ||
        "7d") as jwt.SignOptions["expiresIn"],
    }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupUser,
  loginUser,
};
