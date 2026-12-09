USE skillswap;
CREATE TABLE IF NOT EXISTS meetings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    swap_request_id INT NOT NULL,
    starts_at DATETIME(3) NOT NULL COMMENT 'UTC',
    details VARCHAR(500) NOT NULL DEFAULT '',
    status ENUM('scheduled','cancelled','completed') NOT NULL DEFAULT 'scheduled',
    FOREIGN KEY (swap_request_id) REFERENCES swap_requests(id),
    INDEX (swap_request_id, starts_at)
) ENGINE=InnoDB;
