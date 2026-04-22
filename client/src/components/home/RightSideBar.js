import React from 'react';
import { useSelector, useDispatch } from "react-redux";

import UserCard from "../UserCard";
import FollowBtn from "../FollowBtn";
import LoadIcon from "../../images/loading.gif";
import Status from "./Status";
import NewsQuizWidget from "./NewsQuizWidget";

import { getSuggestions } from "../../redux/actions/suggestionsAction";


const RightSideBar = () => {

    const { auth, suggestions } = useSelector((state) => state);
    const dispatch = useDispatch();


    return (
      <div className="my-4">
        <div className="right_column_composer">
          <Status compact />
        </div>
        <div className="d-flex justify-content-between align-items-center my-2">
          <h5
            className="color-c1"
            style={{ textShadow: "var(--outer-shadow)" }}
          >
            Suggestions
          </h5>
          {!suggestions.loading && (
            <div className="outer-shadow hover-in-shadow btn-1 d-flex justify-content-center align-items-center">
              <i
                className="fas fa-redo "
                style={{ cursor: "pointer" }}
                onClick={() => dispatch(getSuggestions(auth.token))}
              />
            </div>
          )}
        </div>

        {suggestions.loading ? (
          <img
            src={LoadIcon}
            alt="Loading..."
            className="d-block mx-auto my-4"
          />
        ) : (
          <div className="suggestions">
            {suggestions.users.map((user) => (
              <div
                key={user._id}
                className=" mb-3 inner-shadow"
                style={{ borderRadius: "5px" }}
              >
                <UserCard key={user._id} user={user}>
                  <FollowBtn key={user._id} user={user} />
                </UserCard>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <NewsQuizWidget />
        </div>
      </div>
    );
}

export default RightSideBar
