import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getAuditLogs } from "../../../redux/actions/adminAction";

const AuditLogs = () => {
  const dispatch = useDispatch();
  const { auth, admin } = useSelector((state) => state);

  useEffect(() => {
    dispatch(getAuditLogs(auth.token));
  }, [dispatch, auth.token]);

  return (
    <div className="main_admin">
      <div className="main__container">
        <div className="main__title">
          <div className="main__greeting">
            <h1>Audit Logs</h1>
            <p>Recent admin actions across the platform.</p>
          </div>
        </div>

        <div className="audit_log_list">
          {admin.audit_logs.map((log) => (
            <div key={log._id} className="audit_log_item">
              <div className="audit_log_header">
                <strong>{log.actor?.username || "Unknown admin"}</strong>
                <span>{new Date(log.createdAt).toLocaleString()}</span>
              </div>
              <div className="audit_log_action">{log.action.replace(/_/g, " ")}</div>
              <div className="audit_log_meta">
                <span>Entity: {log.entityType}</span>
                <span>ID: {log.entityId || "N/A"}</span>
              </div>
            </div>
          ))}
          {admin.audit_logs.length === 0 && (
            <div className="audit_log_item">No audit logs yet.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;
