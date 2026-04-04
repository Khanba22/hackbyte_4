import { Property } from "./Property";
export interface Model {
  name: string;
  properties: Property[];
  options: {
    timestamps: boolean;
  };
}