import { apiEnv } from "@repo/env/api";
import { app } from "./app";

app.listen(apiEnv.PORT);

console.log(`api listening on http://localhost:${apiEnv.PORT}`);
