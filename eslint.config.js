import ts from "typescript-eslint";
export default [
  ...ts.configs.recommended,
  {
    files: ["src/*.js"],
    rules: { "@typescript-eslint/no-unused-vars": "off" },
  },
];
