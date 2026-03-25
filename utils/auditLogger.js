const AuditLog = require("../models/auditLogModel");

const createAuditLog = async ({
  actor,
  action,
  entityType = "system",
  entityId = "",
  details = {},
  req,
}) => {
  if (!actor || !action) return null;

  return AuditLog.create({
    actor,
    action,
    entityType,
    entityId: entityId ? String(entityId) : "",
    details,
    ipAddress: req?.ip || req?.headers["x-forwarded-for"] || "",
  });
};

module.exports = {
  createAuditLog,
};
