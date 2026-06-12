import * as React from "react"

export function Logo(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className="h-10 w-10 text-primary"
      {...props}
    >
      <path d="M4 18.5H8V11.5H4V18.5ZM10 18.5H14V5.5H10V18.5ZM16 18.5H20V14.5H16V18.5Z" />
    </svg>
  )
}
