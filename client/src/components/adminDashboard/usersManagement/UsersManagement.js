import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Avatar from "../../Avatar";
import {
  deleteManagedUser,
  getManagedUsers,
  updateManagedUserRole,
} from "../../../redux/actions/adminAction";

const UsersManagement = () => {
  const dispatch = useDispatch();
  const { auth, admin } = useSelector((state) => state);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(getManagedUsers({ token: auth.token }));
  }, [dispatch, auth.token]);

  const users = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return admin.managed_users;

    return admin.managed_users.filter((user) =>
      [user.fullname, user.username, user.email]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [admin.managed_users, search]);

  const totalAdmins = admin.managed_users.filter((user) => user.role === "admin").length;
  const totalRegularUsers = admin.managed_users.filter((user) => user.role !== "admin").length;

  const handleRoleToggle = (user) => {
    const nextRole = user.role === "admin" ? "user" : "admin";
    dispatch(
      updateManagedUserRole({
        token: auth.token,
        userId: user._id,
        role: nextRole,
      })
    );
  };

  const handleDelete = (user) => {
    const confirmed = window.confirm(`Delete ${user.username}'s account? This cannot be undone.`);
    if (!confirmed) return;

    dispatch(
      deleteManagedUser({
        token: auth.token,
        userId: user._id,
      })
    );
  };

  return (
    <div className="main_admin">
      <div className="main__container">
        <div className="main__title">
          <div className="main__greeting">
            <h1>Hello {auth.user.username}</h1>
            <p>Manage platform users, roles, and account access.</p>
          </div>
        </div>

        <div className="users_mgmt_stats">
          <div className="users_mgmt_stat_card">
            <span>Total users</span>
            <strong>{admin.managed_users.length}</strong>
          </div>
          <div className="users_mgmt_stat_card">
            <span>Admins</span>
            <strong>{totalAdmins}</strong>
          </div>
          <div className="users_mgmt_stat_card">
            <span>Regular users</span>
            <strong>{totalRegularUsers}</strong>
          </div>
        </div>

        <div className="users_mgmt_toolbar">
          <input
            type="text"
            placeholder="Search by name, username, or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button
            type="button"
            className="users_mgmt_refresh"
            onClick={() => dispatch(getManagedUsers({ token: auth.token }))}
          >
            Refresh
          </button>
        </div>

        <div className="users_mgmt_list">
          {users.map((user) => {
            const isCurrentUser = user._id === auth.user._id;

            return (
              <div key={user._id} className="users_mgmt_row">
                <div className="users_mgmt_identity">
                  <Avatar src={user.avatar} size="big-avatar" />
                  <div className="users_mgmt_identity_text">
                    <strong>{user.fullname}</strong>
                    <span>@{user.username}</span>
                    <small>{user.email}</small>
                  </div>
                </div>

                <div className="users_mgmt_meta">
                  <span className={`users_mgmt_role users_mgmt_role_${user.role}`}>
                    {user.role}
                  </span>
                  <span>{new Date(user.createdAt).toLocaleDateString()}</span>
                </div>

                <div className="users_mgmt_actions">
                  <button
                    type="button"
                    onClick={() => handleRoleToggle(user)}
                    disabled={isCurrentUser}
                  >
                    {user.role === "admin" ? "Make user" : "Make admin"}
                  </button>
                  <button
                    type="button"
                    className="users_mgmt_delete"
                    onClick={() => handleDelete(user)}
                    disabled={isCurrentUser}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}

          {!users.length && (
            <div className="users_mgmt_empty">No users matched your search.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UsersManagement;
