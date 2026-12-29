const DIRECTIVE_RE =
  /^\s*(oxlint-disable(?:-next-line|-line)?|oxlint-enable|eslint-disable(?:-next-line|-line)?|eslint-enable|@ts-expect-error|@ts-ignore|@ts-nocheck|\/\s*<reference\b|@__PURE__)\b/;

const DERIVED_TABLES = new Set(["flashcardSummaries", "deckCounters"]);
const WRITE_METHODS = new Set(["insert", "patch", "replace", "delete"]);

function getPropertyName(node) {
  if (!node) return null;
  if (node.type === "Identifier") return node.name;
  if (node.type === "Literal" && typeof node.value === "string") return node.value;
  return null;
}

const noComments = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow code comments; only tool directives are allowed.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        const sourceCode = context.sourceCode ?? context.getSourceCode();
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type === "Shebang") continue;
          const value = comment.value;
          if (DIRECTIVE_RE.test(value)) {
            if (/\s--\s/.test(value)) {
              context.report({
                loc: comment.loc,
                message: "Remove explanatory prose from lint directives; keep only the directive.",
              });
            }
            continue;
          }
          context.report({
            loc: comment.loc,
            message: "Do not write code comments. Make the code self-explanatory instead.",
          });
        }
      },
    };
  },
};

const noNativeTitle = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow native HTML title attributes in favor of Tooltip.",
    },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name?.type !== "JSXIdentifier") return;
        const tag = node.name.name;
        if (!/^[a-z]/.test(tag) || tag === "iframe") return;
        for (const attr of node.attributes ?? []) {
          if (attr.type === "JSXAttribute" && attr.name?.name === "title") {
            context.report({
              node: attr,
              message:
                "Use <Tooltip> from @/components/ui/tooltip instead of the native title attribute.",
            });
          }
        }
      },
    };
  },
};

const noChainedTypeAssertions = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow chained type assertions such as `value as unknown as T`.",
    },
    schema: [],
  },
  create(context) {
    return {
      TSAsExpression(node) {
        if (node.expression?.type === "TSAsExpression") {
          context.report({
            node,
            message:
              "Avoid chained type assertions (`as A as B`). Narrow or type the value directly.",
          });
        }
      },
    };
  },
};

const noDerivedTableWrites = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow direct writes to derived summary tables outside triggers.",
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee?.type !== "MemberExpression") return;
        const method = getPropertyName(node.callee.property);
        if (!method || !WRITE_METHODS.has(method)) return;
        const obj = node.callee.object;
        const isDb =
          (obj?.type === "Identifier" && (obj.name === "db" || obj.name === "innerDb")) ||
          (obj?.type === "MemberExpression" &&
            (getPropertyName(obj.property) === "db" ||
              getPropertyName(obj.property) === "innerDb"));
        if (!isDb) return;
        const firstArg = node.arguments?.[0];
        if (
          firstArg?.type === "Literal" &&
          typeof firstArg.value === "string" &&
          DERIVED_TABLES.has(firstArg.value)
        ) {
          context.report({
            node,
            message: `Do not write directly to "${firstArg.value}". Triggers in convex/model/summaries.ts maintain derived tables.`,
          });
        }
      },
    };
  },
};

const noStorageGetUrl = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow exposing Convex storage URLs directly.",
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee?.type !== "MemberExpression") return;
        if (getPropertyName(node.callee.property) !== "getUrl") return;
        const obj = node.callee.object;
        const isStorage =
          (obj?.type === "Identifier" && obj.name === "storage") ||
          (obj?.type === "MemberExpression" && getPropertyName(obj.property) === "storage");
        if (!isStorage) return;
        context.report({
          node,
          message:
            "Never call storage.getUrl(). Serve media only through authenticated routes in convex/http.ts.",
        });
      },
    };
  },
};

export default {
  meta: { name: "armin" },
  rules: {
    "no-comments": noComments,
    "no-native-title": noNativeTitle,
    "no-chained-type-assertions": noChainedTypeAssertions,
    "no-derived-table-writes": noDerivedTableWrites,
    "no-storage-get-url": noStorageGetUrl,
  },
};
