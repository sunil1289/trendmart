// import jwt from 'jsonwebtoken'

// const decodeBearer = (req, res) => {
//   const authHeader = req.headers.authorization

//   if (!authHeader) {
//     res.status(401).json({ message: 'Unauthorized' })
//     return null
//   }

//   const token = authHeader.split(' ')[1]
//   if (!token) {
//     res.status(401).json({ message: 'Invalid token format' })
//     return null
//   }

//   try {
//     return jwt.verify(token, process.env.JWT_SECRET)
//   } catch (error) {
//     if (error instanceof jwt.TokenExpiredError) {
//       res.status(401).json({ message: 'Token expired' })
//     } else if (error instanceof jwt.JsonWebTokenError) {
//       res.status(401).json({ message: 'Invalid token' })
//     } else {
//       res.status(500).json({ message: 'Internal server error' })
//     }
//     return null
//   }
// }

// /** Customer authentication. Admin tokens are NOT accepted here. */
// export const authMiddleware = (req, res, next) => {
//   const decoded = decodeBearer(req, res)
//   if (!decoded) return
//   if (decoded.role === 'admin' || !decoded.userId) {
//     return res.status(401).json({ message: 'Invalid token' })
//   }
//   req.user = decoded
//   next()
// }

// /** Admin authentication. Customer tokens are NOT accepted here. */
// export const adminAuthMiddleware = (req, res, next) => {
//   const decoded = decodeBearer(req, res)
//   if (!decoded) return
//   if (decoded.role !== 'admin' || !decoded.adminId) {
//     return res.status(403).json({ message: 'Administrator access required' })
//   }
//   req.admin = decoded
//   next()
// }

// /**
//  * Rejects customers whose account was disabled by an admin, even if their JWT is still valid.
//  * Must run after authMiddleware.
//  */
// export const requireActiveUser = (userModel) => async (req, res, next) => {
//   try {
//     const active = await userModel.isActive(req.user.userId)
//     if (!active) return res.status(403).json({ message: 'Account is disabled or does not exist' })
//     next()
//   } catch (error) {
//     next(error)
//   }
// }
import jwt from "jsonwebtoken";

const decodeBearer = (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({ message: "Unauthorized" });
    return null;
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    res.status(401).json({ message: "Invalid token format" });
    return null;
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: "Token expired" });
    } else if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ message: "Invalid token" });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
    return null;
  }
};

/** Customer authentication. Admin tokens are NOT accepted here. */
export const authMiddleware = (req, res, next) => {
  const decoded = decodeBearer(req, res);
  if (!decoded) return;
  if (decoded.role === "admin" || !decoded.userId) {
    return res.status(401).json({ message: "Invalid token" });
  }
  req.user = decoded;
  next();
};

/** Admin authentication. Customer tokens are NOT accepted here. */
export const adminAuthMiddleware = (req, res, next) => {
  const decoded = decodeBearer(req, res);
  if (!decoded) return;
  if (decoded.role !== "admin" || !decoded.adminId) {
    return res.status(403).json({ message: "Administrator access required" });
  }
  req.admin = decoded;
  next();
};

/**
 * Rejects customers whose account was disabled by an admin, even if their JWT is still valid.
 * Must run after authMiddleware.
 */
export const requireActiveUser = (userModel) => async (req, res, next) => {
  try {
    const valid = await userModel.isTokenValid(req.user.userId, req.user.iat);
    if (!valid)
      return res.status(403).json({
        message:
          "Account is disabled or your session is no longer valid. Please log in again.",
      });
    next();
  } catch (error) {
    next(error);
  }
};
