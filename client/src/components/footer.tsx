const currentYear = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t">
      <div className="flex items-center justify-between px-4 py-6 text-sm text-muted-foreground">
        <span className="font-heading font-medium text-foreground">
          Sourcebook
        </span>
        <span>&copy; {currentYear} Sourcebook</span>
      </div>
    </footer>
  )
}
