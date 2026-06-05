export type NodeCategory = "data" | "cleaning" | "transform" | "ml" | "eval" | "viz";

export interface NodeCatalogEntry {
  type: string;
  label: string;
  category: NodeCategory;
  icon?: string;
  implemented?: boolean;
  inputs: { name: string; type: string; required?: boolean }[];
  outputs: { name: string; type: string }[];
}
