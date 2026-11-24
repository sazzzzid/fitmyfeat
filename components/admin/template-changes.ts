export interface TemplateFlags {
  view: boolean;
  create: boolean;
  manage: boolean;
}

/** Only the booleans that differ. An empty object means no request. */
export function changedFlags(current: TemplateFlags, next: TemplateFlags): Partial<TemplateFlags> {
  const body: Partial<TemplateFlags> = {};
  if (current.view !== next.view) {
    body.view = next.view;
  }
  if (current.create !== next.create) {
    body.create = next.create;
  }
  if (current.manage !== next.manage) {
    body.manage = next.manage;
  }
  return body;
}
