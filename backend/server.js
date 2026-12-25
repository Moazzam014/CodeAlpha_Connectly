import app from "./src/app.js";
app.listen(Number(process.env.PORT), "127.0.0.1", () =>
  console.log("Connectly API ready"),
);
