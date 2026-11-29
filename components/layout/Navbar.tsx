import { getCurrentUser } from "@/lib/auth";
import NavbarMenu from "./NavbarMenu";

export default async function Navbar() {
  const user = await getCurrentUser();
  return (
    <NavbarMenu
      user={user && { firstName: user.firstName, lastName: user.lastName, role: user.role }}
    />
  );
}
