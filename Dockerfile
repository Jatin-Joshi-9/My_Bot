# Use the official Nginx image from Docker Hub.
# 'alpine' is a very small version, which is efficient.
FROM nginx:alpine

# Copy only necessary files, exclude .env
COPY index.html /usr/share/nginx/html/
COPY style.css /usr/share/nginx/html/
COPY script.js /usr/share/nginx/html/

# Tell Docker that the container will listen on port 80.
EXPOSE 80

# The command to run when the container starts.
# This starts the Nginx server.
CMD ["nginx", "-g", "daemon off;"]
