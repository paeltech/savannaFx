import { mountToaster } from "@/toaster";
import { Providers } from "@/app-runtime";
import NotificationDropdown from "./NotificationDropdown";

mountToaster();

/** The notification menu for public pages, which load the app runtime only for signed-in visitors. */
const HeaderNotifications = () => (
  <Providers>
    <NotificationDropdown />
  </Providers>
);

export default HeaderNotifications;
