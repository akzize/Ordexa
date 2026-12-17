import { defineConfig } from "eslint/config";
import next from "eslint-config-next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TRANSLATE = "Show texts through t('…') from useT, and add the French to locales/fr.ts.";
const TEXT_PROPS =
    "aria-label|ariaLabel|alt|title|placeholder|label|hint|description|confirmLabel|confirmingLabel|submitLabel|submittingLabel";

export default defineConfig([{
    extends: [...next],
}, {
    // Catches most texts that were not translated. Product names and symbols are fine.
    files: ["app/**/*.tsx", "components/**/*.tsx", "context/**/*.tsx"],
    ignores: ["app/layout.tsx"],
    rules: {
        "react/jsx-no-literals": ["error", {
            allowedStrings: [
                "Ordexa", "GitHub", "H1", "H2", "Ctrl/⌘ K", "</>", "↑↓ · ↵",
                "·", "(", ")", "+", "/", "%", ":",
            ],
        }],
        "no-restricted-syntax": ["error", {
            selector: `JSXAttribute[name.name=/^(${TEXT_PROPS})$/] > Literal[value=/[A-Za-z]{2}/]`,
            message: TRANSLATE,
        }, {
            selector: "JSXExpressionContainer > ConditionalExpression > Literal[value=/^[A-Z]/]",
            message: TRANSLATE,
        }, {
            selector: "CallExpression[callee.name='showToast'] > :matches(Literal, TemplateLiteral)",
            message: TRANSLATE,
        }],
    },
}]);
