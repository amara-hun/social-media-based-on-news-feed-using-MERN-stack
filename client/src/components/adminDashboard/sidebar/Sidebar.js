import { Link } from 'react-router-dom'
import { useDispatch } from "react-redux";
import { logout } from "../../../redux/actions/authAction";
import "./Sidebar.css";
import React, { useState } from "react";
import Main from "../main/Main";
import AdminManagement from "../adminManagement/AdminManagement";
import Spam from "../spamManagement/Spam";
import UsersManagement from "../usersManagement/UsersManagement";
import AuditLogs from "../auditLogs/AuditLogs";


const Sidebar = () => {
  const dispatch = useDispatch();
    const [adminMenu, setAdminMenu] = useState(1);


  return (
    <>
      {adminMenu === 1 && <Main />}
      {adminMenu === 2 && <AdminManagement />}
      {adminMenu === 3 && <Spam />}
      {adminMenu === 4 && <UsersManagement />}
      {adminMenu === 5 && <AuditLogs />}

      <div className="sidebar_responsive" id="sidebar">
        <div className="sidebar__title">
          <div className="sidebar__img">
            <h1>Social HUB</h1>
          </div>
          <i className="fa fa-times" id="sidebarIcon" aria-hidden="true"></i>
        </div>

        <div className="sidebar__menu">
          <button
            type="button"
            className={`sidebar__link ${adminMenu === 1 && "active_menu_link"}`}
            onClick={() => setAdminMenu(1)}
          >
            <i className="fa fa-th"></i>
            <span>Dashboard</span>
          </button>
          <h2>ADMIN CONTROL</h2>
          <button
            type="button"
            className={`sidebar__link ${adminMenu === 2 && "active_menu_link"}`}
            onClick={() => setAdminMenu(2)}
          >
            <i className="fa fa-lock" aria-hidden="true"></i>
            <span>Admin Management</span>
          </button>
          <button
            type="button"
            className={`sidebar__link ${adminMenu === 3 && "active_menu_link"}`}
            onClick={() => setAdminMenu(3)}
          >
            <i className="fa fa-ban"></i>
            <span>Spams Management</span>
          </button>
          <button
            type="button"
            className={`sidebar__link ${adminMenu === 4 && "active_menu_link"}`}
            onClick={() => setAdminMenu(4)}
          >
            <i className="fa fa-wrench"></i>
            <span>Users Management</span>
          </button>
          <button
            type="button"
            className={`sidebar__link ${adminMenu === 5 && "active_menu_link"}`}
            onClick={() => setAdminMenu(5)}
          >
            <i className="fa fa-archive"></i>
            <span>Audit Logs</span>
          </button>
          <div className="sidebar__link" aria-hidden="true">
            <i className="fa fa-handshake-o"></i>
            <span>Coming Soon</span>
          </div>

          <div className="sidebar__logout">
            <i className="fa fa-power-off"></i>
            <Link to="/" onClick={() => dispatch(logout())}>
              Log out
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
