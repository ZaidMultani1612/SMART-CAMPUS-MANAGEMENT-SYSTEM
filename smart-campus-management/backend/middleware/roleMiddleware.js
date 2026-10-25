/**
 * Role-based authorization middleware
 * @param  {...string} roles Allowed roles ('admin', 'faculty', 'student')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required prior to authorization.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to [${roles.join(', ')}] role(s). Your role is: ${req.user.role}.`
      });
    }

    next();
  };
};

module.exports = { authorize };
