import { Link, useRoute, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, Users, FileSpreadsheet, FormInput,
  KeyRound, BookOpen, Search, ShieldCheck, MessageSquare, LogOut, ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/",             label: "Analytics",      icon: LayoutDashboard },
  { href: "/ai-users",     label: "AI Users",       icon: Users },
  { href: "/files",        label: "Files",          icon: FileSpreadsheet },
  { href: "/form-gen",     label: "Form Generator", icon: FormInput },
  { href: "/api-keys",     label: "API Keys",       icon: KeyRound },
  { href: "/audit-logs",   label: "Audit Logs",     icon: BookOpen },
  { href: "/query-logs",   label: "Query Logs",     icon: Search },
  { href: "/admin-users",  label: "Admin Users",    icon: ShieldCheck },
  { href: "/whatsapp",     label: "WhatsApp",       icon: MessageSquare },
];

function NavItem({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) {
  const [active] = useRoute(href === "/" ? "/" : `${href}*`);
  return (
    <Link href={href}>
      <span className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}>
        <Icon size={16} />
        {label}
        {active && <ChevronRight size={14} className="ml-auto opacity-60" />}
      </span>
    </Link>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-sidebar border-r border-sidebar-border flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <FileSpreadsheet size={14} className="text-primary-foreground" />
            </div>
            <span className="font-bold text-sidebar-foreground text-sm">SheetMind</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {nav.map(item => <NavItem key={item.href} {...item} />)}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center justify-between px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.username ?? "Admin"}</p>
              <p className="text-[11px] text-muted-foreground">Administrator</p>
            </div>
            <Button size="icon" variant="ghost" onClick={handleLogout} title="Logout">
              <LogOut size={15} />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
