const errorMiddleware = (err, req, res, next) => {
    console.error(err);
    const statusCode = Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : 500;
    const message = statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error';
    const response = {
        success: false,
        message
    };
    if (process.env.NODE_ENV === 'development' && err.stack) {
        response.error = err.stack;
    }
    res.status(statusCode).json(response);
};
module.exports = errorMiddleware;
