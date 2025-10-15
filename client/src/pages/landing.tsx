import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Server, Shield, Users, TrendingUp } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
              <Server className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-semibold">K8s Multi-Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild data-testid="button-login">
              <a href="/api/login">Sign In</a>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20 text-center max-w-4xl">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
          <Shield className="h-4 w-4" />
          Enterprise-Grade Kubernetes Management
        </div>
        <h2 className="text-4xl md:text-5xl font-semibold mb-6 leading-tight">
          Centralized Dashboard for
          <br />
          <span className="text-primary">Multi-Cluster Monitoring</span>
        </h2>
        <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
          Securely connect and monitor multiple Kubernetes clusters from a single interface.
          Role-based access control ensures users see only what they need.
        </p>
        <Button size="lg" asChild data-testid="button-get-started">
          <a href="/api/login">
            Get Started
          </a>
        </Button>
      </section>

      {/* Features */}
      <section className="container mx-auto px-6 py-16 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="hover-elevate">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-chart-1/20 flex items-center justify-center mb-4">
                <Server className="h-6 w-6 text-chart-1" />
              </div>
              <CardTitle>Multi-Cluster Support</CardTitle>
              <CardDescription>
                Connect to unlimited Kubernetes clusters using secure Bearer token authentication
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-chart-2/20 flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-chart-2" />
              </div>
              <CardTitle>Role-Based Access</CardTitle>
              <CardDescription>
                Granular permissions allow admins to control which users can access specific clusters
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <div className="h-12 w-12 rounded-lg bg-chart-3/20 flex items-center justify-center mb-4">
                <TrendingUp className="h-6 w-6 text-chart-3" />
              </div>
              <CardTitle>Real-Time Metrics</CardTitle>
              <CardDescription>
                Monitor cluster health, node status, pod distribution, and service availability in real-time
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border mt-20">
        <div className="container mx-auto px-6 py-8 text-center text-sm text-muted-foreground">
          © 2025 K8s Multi-Dashboard Aggregator. Secure cluster management platform.
        </div>
      </footer>
    </div>
  );
}
