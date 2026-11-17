import NavigationBar from "@/components/layouts/NavBar";
import { DeskDispatchTicker } from "@/components/layouts/DeskDispatchTicker";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavigationBar />
      <main className="flex flex-1 justify-center items-center flex-col">{children}</main>
    </div>
  );
}
