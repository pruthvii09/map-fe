"use client";

import Link from "next/link";
import { Button } from "./button";
import { useCurrentUser, useLogout } from "@/lib/hooks/useAuth";
import { LogOut, User, LayoutDashboard, History } from "lucide-react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "./navigation-menu";

const Navbar = () => {
  const { data, isLoading } = useCurrentUser();
  const logout = useLogout();

  const user = data?.user;

  return (
    <nav className="flex justify-between h-14 items-center sticky top-0 backdrop-blur-lg w-full gap-2 py-1 px-4 sm:px-6 lg:px-8 border-b border-stone-200 z-50">
      <Link className="uppercase text-lg sm:text-xl font-semibold tracking-tight" href="/">
        Auto Run
      </Link>
      <div className="flex justify-end gap-1.5 sm:gap-2 items-center">
        {isLoading ? (
          <div className="h-8 w-16 sm:w-20 bg-stone-200 animate-pulse rounded-md" />
        ) : user ? (
          <NavigationMenu viewport={false}>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger className="bg-transparent hover:bg-stone-100 data-[state=open]:bg-stone-100 gap-1.5 sm:gap-2 px-1.5 sm:px-2">
                  <div className="w-7 h-7 rounded-full bg-stone-800 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <span className="hidden sm:inline text-sm font-medium truncate max-w-[100px]">
                    {user.name}
                  </span>
                </NavigationMenuTrigger>
                <NavigationMenuContent className="absolute top-full right-0 left-auto mt-1.5 min-w-[160px] sm:min-w-[180px]">
                  <div className="p-1">
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-stone-500 shrink-0" />
                      <span className="text-sm">Dashboard</span>
                    </Link>
                    <Link
                      href="/history"
                      className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <History className="w-4 h-4 text-stone-500 shrink-0" />
                      <span className="text-sm">Run History</span>
                    </Link>
                    <div className="h-px bg-stone-200 my-1" />
                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-2 px-3 py-2 rounded-md hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span className="text-sm">Logout</span>
                    </button>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        ) : (
          <>
            <Link href="/login">
              <Button
                className="text-[10px] sm:text-xs uppercase rounded-md px-2 sm:px-3 h-8 sm:h-9"
                variant="authOutline"
              >
                Sign In
              </Button>
            </Link>
            <Link href="/signup">
              <Button
                className="text-[10px] sm:text-xs uppercase rounded-md px-2 sm:px-3 h-8 sm:h-9"
                variant="authPrimary"
              >
                Sign Up
              </Button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
