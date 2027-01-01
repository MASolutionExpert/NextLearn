import { useTranslation } from "react-i18next";

import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

interface UserAvatarProps {
  userName: string;
  profilePictureUrl?: string | null;
  className?: string;
}

export const UserAvatar = ({ userName, profilePictureUrl, className }: UserAvatarProps) => {
  const { t } = useTranslation();

  return (
    <Avatar className={className}>
      {profilePictureUrl && (
        <AvatarImage
          src={profilePictureUrl}
          alt={t("a11y.avatarFor", { name: userName })}
          className="block size-full max-h-full max-w-full object-cover"
        />
      )}
      <AvatarFallback aria-label={t("a11y.avatarFor", { name: userName })}>
        {Array.from(userName.trim())[0]?.toUpperCase() || "•"}
      </AvatarFallback>
    </Avatar>
  );
};
