import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  Spinner,
} from "@/components/ui";

export function FeedbackDemo() {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        <Badge>Neutral</Badge>
        <Badge variant="accent">Accent</Badge>
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Warning</Badge>
        <Badge variant="danger">Danger</Badge>
        <Badge variant="info">Info</Badge>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Alert variant="info" title="Information">
          Polite announcement using <code>role=&quot;status&quot;</code>.
        </Alert>
        <Alert variant="success" title="Saved">
          Changes were stored.
        </Alert>
        <Alert variant="warning" title="Check your input">
          Urgent variants use <code>role=&quot;alert&quot;</code>.
        </Alert>
        <Alert variant="danger" title="Something failed">
          Colour is never the only signal.
        </Alert>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Loaded card</CardTitle>
            <CardDescription>
              Composed from header, content and footer parts.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            Cards are plain containers with no behaviour.
          </CardContent>
          <CardFooter>
            <Button size="sm" variant="secondary">
              Details
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardContent className="space-y-3" aria-busy="true">
            <p className="sr-only" role="status">
              Loading card
            </p>
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="flex items-center gap-2 pt-2">
              <Spinner label="Loading content" />
              <span className="text-muted text-sm">Spinner with accessible name</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <EmptyState
        title="No items yet"
        description="Empty states explain what is missing and offer a next step."
        action={<Button variant="secondary">Create an item</Button>}
      />
    </div>
  );
}
