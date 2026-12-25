import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { getProfile } from "../../api/users";
import { Seo } from "../../components/Seo";
import { Loaded, PageHead } from "../../components/ui";
import { ProfileView } from "./ProfileView";

export const ProfilePage = () => {
  const { username } = useParams();
  const query = useQuery({ queryKey: ["profile", username], queryFn: () => getProfile(username) });
  return (
    <div className="page">
      <Loaded query={query}>
        {(profile) => (
          <>
            <Seo title={`${profile.name} (${profile.username})`} description={`${profile.name} on CodeFlow: contest rating, problems solved and activity.`} />
            <PageHead title={profile.name}>{profile.username}</PageHead>
            <ProfileView profile={profile} />
          </>
        )}
      </Loaded>
    </div>
  );
};
