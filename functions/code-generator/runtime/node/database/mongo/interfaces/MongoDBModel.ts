
import { Model } from "@/interfaces/Property";
import { Property } from "@/interfaces/Property";
export interface MongoDBModel extends Model {
  name: string;
  properties: Property[];
  options?: {
    timestamps?: boolean;
    collection?: string;
    versionKey?: boolean;
  };
}

