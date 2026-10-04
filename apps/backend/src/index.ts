import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const prisma = new PrismaClient();

app.disable("x-powered-by");

const corsOptions = {
  origin: [
    "http://localhost:5173",
    "https://naticake-workspace-frontend-three.vercel.app",
  ],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
};
app.use(cors(corsOptions));

app.use(express.json());

app.get("/api/health", async (req, res) => {
  try {
    const usersCount = await prisma.user.count();
    res.json({
      status: "ok",
      message: "Naticake API corriendo y BD conectada exitosamente",
      usersRegistered: usersCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: "Fallo la conexión a la base de datos",
    });
  }
});

if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Servidor de Naticake inicializado en el puerto ${PORT}`);
  });
}

export default app;
