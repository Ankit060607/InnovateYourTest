
import cv2

CAMERAS = [
    "192.168.80.43",
    "192.168.80.87",
    "192.168.80.88"
]

PATHS = [
    "/cam/realmonitor?channel=1&subtype=0",
    "/Streaming/Channels/101"
]

def main():
    for ip in CAMERAS:
        for path in PATHS:
            url = f"rtsp://{ip}:554{path}"

            print("Checking:", url)

            cap = cv2.VideoCapture(url, cv2.CAP_FFMPEG)

            if cap.isOpened():
                ret, frame = cap.read()

                if ret and frame is not None:
                    print("Anonymous stream available:", ip)

                    while True:
                        ret, frame = cap.read()

                        if not ret:
                            print("Stream disconnected")
                            break

                        cv2.imshow("CP PLUS LIVE CAMERA", frame)

                        if cv2.waitKey(1) & 0xFF == ord("q"):
                            break

                    cap.release()
                    cv2.destroyAllWindows()
                    return

            cap.release()

    print("No anonymously accessible stream found.")
    print("Camera may require authentication or a different RTSP path.")

if __name__ == "__main__":
    main()
