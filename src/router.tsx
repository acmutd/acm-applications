import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "@/components/layout/root-layout";
import { AuthGuard } from "@/components/guards/AuthGuard";
import { InternalGuard } from "@/components/guards/InternalGuard";
import { ManagerGuard } from "@/components/guards/ManagerGuard";
import { Home } from "@/pages/Home";
import { Login } from "@/pages/Login";
import { Applications } from "@/pages/Applications";
import { ApplicationDetail } from "@/pages/ApplicationDetail";
import { Apply } from "@/pages/Apply";
import { MyApplications } from "@/pages/MyApplications";
import { Dashboard } from "@/pages/manage/Dashboard";
import { CreateApplication } from "@/pages/manage/CreateApplication";
import { ViewSubmissions } from "@/pages/manage/ViewSubmissions";
import { SendRejections } from "@/pages/manage/SendRejections";
import { ReviewSubmission } from "@/pages/manage/ReviewSubmission";
import { ViewMySubmission } from "@/pages/ViewMySubmission";
import { Privacy } from "@/pages/Privacy";
import { NotFound } from "@/pages/NotFound";

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Public routes
      { index: true, element: <Home /> },
      { path: "login", element: <Login /> },
      { path: "applications", element: <Applications /> },
      { path: "applications/:id", element: <ApplicationDetail /> },
      { path: "privacy", element: <Privacy /> },

      // Auth-required routes
      {
        element: <AuthGuard />,
        children: [
          { path: "apply/:id", element: <Apply /> },
          { path: "my-applications", element: <MyApplications /> },
          { path: "my-applications/:subId", element: <ViewMySubmission /> },
        ],
      },

      // Internal-only routes
      {
        element: <AuthGuard />,
        children: [
          {
            element: <InternalGuard />,
            children: [
              { path: "manage", element: <Dashboard /> },
              { path: "manage/create", element: <CreateApplication /> },
              {
                element: <ManagerGuard />,
                children: [
                  { path: "manage/:id", element: <ViewSubmissions /> },
                  { path: "manage/:id/edit", element: <CreateApplication /> },
                  { path: "manage/:id/rejections", element: <SendRejections /> },
                  {
                    path: "manage/:id/submissions/:subId",
                    element: <ReviewSubmission />,
                  },
                ],
              },
            ],
          },
        ],
      },

      // Fallback
      { path: "*", element: <NotFound /> },
    ],
  },
]);
