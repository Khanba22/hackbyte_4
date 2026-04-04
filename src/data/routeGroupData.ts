import { RouteGroupInterface } from "@/interfaces/uiNodeInterfaces/RouteGroupNodeInterface";

/**
 * Route Groups Data
 * Stores UI-only route group configurations (separate from backendState)
 */
export interface RouteGroupsData {
  routeGroups: RouteGroupInterface[];
}

// Empty initial data
export const routeGroupsData: RouteGroupsData = {
  routeGroups: [],
};

