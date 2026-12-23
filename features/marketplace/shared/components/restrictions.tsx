export function RestrictionList({ restrictions }: { restrictions: readonly string[] }) {
  if (restrictions.length === 0) {
    return null;
  }
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
      {restrictions.map((restriction, index) => (
        <li key={`${restriction}-${index}`}>{restriction}</li>
      ))}
    </ul>
  );
}
