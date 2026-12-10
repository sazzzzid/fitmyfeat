"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import ReactCalendar, { type CalendarProps } from "react-calendar"
import { cn } from "cn"

/**
 * react-calendar with the FitMyFeat look. Its stock stylesheet is not imported; the `.calendar` rules in
 * `app/globals.css` style it with theme tokens, so range ends use the neon primary in light and dark.
 */
function Calendar({ className, ...props }: CalendarProps) {
  return (
    <ReactCalendar
      locale="en-IN"
      minDetail="decade"
      prevLabel={<ChevronLeftIcon className="size-4" />}
      nextLabel={<ChevronRightIcon className="size-4" />}
      prev2Label={null}
      next2Label={null}
      className={cn("calendar", className)}
      {...props}
    />
  )
}

export { Calendar }
