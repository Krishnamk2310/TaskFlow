const validate = (schema, target = "body") => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join("."),
        message: d.message.replace(/['"]/g, ""),
      }));
      return res.status(422).json({
        status: "error",
        message: "Validation failed",
        errors: details,
      });
    }

    req[target] = value;
    next();
  };
};

module.exports = validate;
