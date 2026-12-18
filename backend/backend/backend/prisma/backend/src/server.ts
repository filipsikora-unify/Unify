import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";
import { AccessToken } from "livekit-server-sdk";

dotenv.config();

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

interface AuthRequest extends Request {
  userId?: string;
}

function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const token = header.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET!) as jwt.JwtPayload;

    if (!decoded.userId) {
      return res.status(401).json({ error: "Invalid token" });
    }

    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

app.post("/v1/auth/register", async (req, res) => {
  try {
    const { email, username, password } = req.body;

    if (!email || !username || !password || password.length < 8) {
      return res.status(400).json({
        error: "Email, username and password of at least 8 characters required"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: String(email).toLowerCase(),
        username: String(username),
        passwordHash
      },
      select: {
        id: true,
        email: true,
        username: true
      }
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET!, {
      expiresIn: "7d"
    });

    res.status(201).json({ user, token });
  } catch {
    res.status(400).json({ error: "Registration failed" });
  }
});

app.post("/v1/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email: String(email).toLowerCase() }
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid login details" });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET!, {
      expiresIn: "7d"
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username
      },
      token
    });
  } catch {
    res.status(500).json({ error: "Login failed" });
  }
});

app.get("/v1/users/me", authenticate, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { id: true, email: true, username: true }
  });

  if (!user) return res.status(404).json({ error: "User not found" });

  res.json(user);
});

app.get("/v1/feed", async (_req, res) => {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      author: {
        select: { id: true, username: true }
      }
    }
  });

  res.json(posts);
});

app.post("/v1/posts", authenticate, async (req: AuthRequest, res) => {
  const { text } = req.body;

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "Post text required" });
  }

  const post = await prisma.post.create({
    data: {
      text: text.trim(),
      authorId: req.userId!
    }
  });

  res.status(201).json(post);
});

app.post("/v1/live/token", authenticate, async (req: AuthRequest, res) => {
  const { roomName } = req.body;

  if (!process.env.LIVEKIT_URL ||
      !process.env.LIVEKIT_API_KEY ||
      !process.env.LIVEKIT_API_SECRET) {
    return res.status(503).json({ error: "LIVE service not configured" });
  }

  if (!roomName || typeof roomName !== "string") {
    return res.status(400).json({ error: "Room name required" });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.userId }
  });

  if (!user) return res.status(404).json({ error: "User not found" });

  const accessToken = new AccessToken(
    process.env.LIVEKIT_API_KEY,
    process.env.LIVEKIT_API_SECRET,
    { identity: user.id }
  );

  accessToken.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true
  });

  res.json({
    serverUrl: process.env.LIVEKIT_URL,
    token: await accessToken.toJwt()
  });
});

const port = Number(process.env.PORT) || 10000;

app.listen(port, "0.0.0.0", () => {
  console.log(`Unify backend running on port ${port}`);
});
