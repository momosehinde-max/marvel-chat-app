function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set to the existing application secret.');
  }

  return process.env.JWT_SECRET;
}

module.exports = {
  getJwtSecret
};
