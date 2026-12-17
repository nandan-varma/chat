import { createBrowserRouter, Outlet } from "react-router";
import { RequireAuth } from "@/components/require-auth";
import { RoomLayout } from "@/components/room-layout";
import { RootLayout } from "@/components/root-layout";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        index: true,
        lazy: async () => {
          const { HomePage } = await import("@/pages/home-page");
          return { Component: HomePage };
        },
      },
      {
        path: "room",
        element: (
          <RequireAuth>
            <Outlet />
          </RequireAuth>
        ),
        children: [
          {
            element: <RoomLayout />,
            children: [
              {
                index: true,
                lazy: async () => {
                  const { RoomListingPage } = await import("@/pages/room-listing-page");
                  return { Component: RoomListingPage };
                },
              },
              {
                path: ":RoomID",
                lazy: async () => {
                  const { RoomPage } = await import("@/pages/room-page");
                  return { Component: RoomPage };
                },
              },
            ],
          },
        ],
      },
      {
        path: "*",
        lazy: async () => {
          const { NotFoundPage } = await import("@/pages/not-found-page");
          return { Component: NotFoundPage };
        },
      },
    ],
  },
]);
