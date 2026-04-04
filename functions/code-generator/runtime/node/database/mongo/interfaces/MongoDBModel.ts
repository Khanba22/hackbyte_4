
import { Model } from "../../../interfaces/Model";
import { Property } from "../../../interfaces/Model";
export interface MongoDBModel extends Model {
  name: string;
  properties: Property[];
  options?: {
    timestamps?: boolean;
    collection?: string;
    versionKey?: boolean;
  };
}

