import AppShell from '@/components/AppShell';

// one shell for every screen: it stays mounted while the screens change.
// the 404 page sits outside this group and has no shell, as before
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
