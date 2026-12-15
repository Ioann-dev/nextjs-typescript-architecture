import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui";

const rows = [
  { component: "Button", client: false, primitive: "Native <button>" },
  { component: "Input", client: false, primitive: "Native <input>" },
  { component: "Dialog", client: true, primitive: "Radix Dialog" },
  { component: "Tabs", client: true, primitive: "Radix Tabs" },
  { component: "Dropdown menu", client: true, primitive: "Radix Dropdown Menu" },
] as const;

export function TableDemo() {
  return (
    <Table caption="Components, their rendering environment and accessibility primitive">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Component</TableHeaderCell>
          <TableHeaderCell>Renders on</TableHeaderCell>
          <TableHeaderCell>Primitive</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.component}>
            <TableHeaderCell scope="row" className="font-medium">
              {row.component}
            </TableHeaderCell>
            <TableCell>
              <Badge variant={row.client ? "info" : "accent"}>
                {row.client ? "Client" : "Server"}
              </Badge>
            </TableCell>
            <TableCell>{row.primitive}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
