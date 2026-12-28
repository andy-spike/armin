declare module "*.mdx" {
  import type { MDXComponents, MDXProps } from "mdx/types";
  import type { ComponentType } from "react";

  export interface DocsFrontmatter {
    title: string;
    description: string;
    sidebar?: {
      label?: string;
      order?: number;
      group?: {
        label?: string;
      };
    };
  }

  export const frontmatter: DocsFrontmatter;
  const MDXContent: ComponentType<MDXProps & { components?: MDXComponents }>;
  export default MDXContent;
}
