import React from 'react'
import Avatar from '../Avatar';
import { useSelector,useDispatch } from "react-redux";
import { GLOBALTYPES } from '../../redux/actions/globalTypes'

const Status = ({ compact = false }) => {
    const { auth } = useSelector(state => state);
    const dispatch = useDispatch();
    return (
      <div className={`status ${compact ? "status_compact" : "my-3"} d-flex`}>
        <div className={`outer-shadow ${compact ? "status_compact_avatar" : "big-avatar-cover"}`}>
          <Avatar src={auth.user.avatar} size="big-avatar" className="" />
        </div>
        <button
          onClick={() => dispatch({ type: GLOBALTYPES.STATUS, payload: true })}
          className="btn-1 outer-shadow hover-in-shadow statusBtn flex-fill "
          style={{ marginLeft: "7px" }}
        >
          <span style={{ textShadow: "var(--outer-shadow)" }}>
            {compact ? "Create a post for your followers" : `${auth.user.username}, What's on your mind?`}
          </span>
        </button>
      </div>
    );
}

export default Status
