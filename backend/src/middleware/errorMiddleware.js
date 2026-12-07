const errorMiddleware = (err, req, res, next) => {
    console.error(err);
    const errorStatus = err.statusCode ?? err.status;
    const statusCode = Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus < 600
        ? errorStatus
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
