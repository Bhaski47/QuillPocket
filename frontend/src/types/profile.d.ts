import type { IconType } from "react-icons";
import { userProfileData } from "./user";

export type Props = {
  data: userProfileData;
};

export type navCardProps = {
  name: string;
  values: number;
  icon: IconType;
  color: string;
};

export type infoCardType = {
    title:string,
    name:string
}