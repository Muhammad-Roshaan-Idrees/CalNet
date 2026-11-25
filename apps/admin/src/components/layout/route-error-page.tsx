import { CompassIcon, TriangleAlertIcon } from "lucide-react"
import { isRouteErrorResponse, Link, useRouteError } from "react-router"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function RouteErrorPage() {
  const error = useRouteError()
  const isNotFound = error === undefined || (isRouteErrorResponse(error) && error.status === 404)

  return (
    <Empty className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">{isNotFound ? <CompassIcon /> : <TriangleAlertIcon />}</EmptyMedia>
        <EmptyTitle>{isNotFound ? "This page doesn't exist" : "Something went wrong"}</EmptyTitle>
        <EmptyDescription>
          {isNotFound
            ? "Check the address, or head back to the dashboard."
            : "The page hit an unexpected error. Reload to try again; if it keeps happening, tell the dev team."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to="/">Back to dashboard</Link>
        </Button>
      </EmptyContent>
    </Empty>
  )
}
