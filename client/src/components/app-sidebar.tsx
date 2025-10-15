import { Server, Users, LayoutDashboard, Activity } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";

export function AppSidebar() {
  const { user, isAdmin } = useAuth();

  const adminItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
    },
    {
      title: "Clusters",
      url: "/clusters",
      icon: Server,
    },
    {
      title: "Users",
      url: "/users",
      icon: Users,
    },
    {
      title: "Audit Logs",
      url: "/audit",
      icon: Activity,
    },
  ];

  const userItems = [
    {
      title: "My Clusters",
      url: "/",
      icon: Server,
    },
  ];

  const items = isAdmin ? adminItems : userItems;

  const getInitials = (user: typeof user) => {
    if (!user) return "U";
    if (user.username) {
      return user.username.slice(0, 2).toUpperCase();
    }
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/logout");
      window.location.href = "/";
    } catch (error) {
      console.error("Logout failed:", error);
      window.location.href = "/";
    }
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
            <Server className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">K8s Dashboard</h2>
            <p className="text-xs text-muted-foreground">Multi-Cluster</p>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{isAdmin ? "Admin" : "Navigation"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user?.profileImageUrl || undefined} className="object-cover" />
            <AvatarFallback>{getInitials(user)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.username || (user?.firstName && user?.lastName
                ? `${user.firstName} ${user.lastName}`
                : user?.email || "User")}
            </p>
            <p className="text-xs text-muted-foreground">
              {isAdmin ? "Administrator" : "User"}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="w-full" data-testid="button-logout" onClick={handleLogout}>
          Sign Out
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
