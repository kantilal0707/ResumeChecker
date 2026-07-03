const express = require("express");
const cors = require("cors");
const cookiParser = require("cookie-parser");
const morgan = require("morgan");
const env = require("./config/env");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const authRouter = require("./routes/auth");
const healthRouter = require("./routes/health");
const resumesRouter = require("./routes/resume");
const { populate } = require("dotenv");
const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookiParser());
if (!env.isProduction) app.use(morgan("dev"));
app.use("/api/auth", authRouter);
app.use("/auth", authRouter);
app.use("/api/health", healthRouter);
app.use("/health", healthRouter);
app.use("/api/resumes", resumesRouter);
app.use("/resumes", resumesRouter);

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(
        `server listening on http://localhost:${env.port} (${env.nodeEnv})`,
      );
    });
  } catch (error) {
    console.error(` failed to start server`, error.message);
    process.exit(1);
  }
}
process.on("unhandledRejection", (reason) => {
  console.error("unhandled rejection", reason);
});

start();

module.exports = app;
