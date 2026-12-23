// import { buildApp } from './build-app.js'

// export const createTestApp = ({ fetchImpl } = {}) => buildApp({ fetchImpl }).app

import { buildApp } from "./build-app.js";

export const createTestApp = ({ fetchImpl, transporter } = {}) =>
  buildApp({ fetchImpl, transporter }).app;
