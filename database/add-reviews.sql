
-- Run add-meetings.sql before add-reviews.sql
USE skillswap;

CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    meeting_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    reviewed_user_id INT NOT NULL,
    rating TINYINT NOT NULL,
    comment VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_review_rating
        CHECK (rating BETWEEN 1 AND 5),

    CONSTRAINT chk_no_self_review
        CHECK (reviewer_id <> reviewed_user_id),

    UNIQUE KEY unique_meeting_review
        (meeting_id, reviewer_id),

    FOREIGN KEY (meeting_id)
        REFERENCES meetings(id),

    FOREIGN KEY (reviewer_id)
        REFERENCES users(id),

    FOREIGN KEY (reviewed_user_id)
        REFERENCES users(id),

    INDEX idx_reviewed_user (reviewed_user_id)

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_general_ci;
