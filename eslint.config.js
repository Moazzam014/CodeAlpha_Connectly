import globals from "globals";
import react from "eslint-plugin-react";
export default [
  { ignores: ["**/dist/**"] },
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react },
    rules: {
      "react/jsx-uses-vars": "error",
      "no-unused-vars": "error",
      "no-undef": "error",
      "no-unreachable": "error",
    },
  },
];
