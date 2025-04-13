-- Update user passwords with correct BCrypt hashes
-- All passwords are hashed using BCrypt with strength 12

-- Update admin password (password: admin123)
UPDATE users SET password_hash = '$2a$12$WA78II5vkstUDMkmy8SbW.DMiWPy/BE9GqeYLRsM2lccXTWprMEM.' 
WHERE username = 'admin';

-- Update support password (password: support123)  
UPDATE users SET password_hash = '$2a$12$JLR21rHcEUdzKYujda/eyOP8ctlIbhu6MXwQL3uHP/4W36eBE.u5i' 
WHERE username = 'support';

-- Update johndoe password (password: user123)
UPDATE users SET password_hash = '$2a$12$Bq/6dwfbyMapaQWZsZWSXOrWeVkMcgWPlF0fKySi.PbohiyB7Hwn6' 
WHERE username = 'johndoe';

-- Update janesmith password (password: user123)  
UPDATE users SET password_hash = '$2a$12$Bq/6dwfbyMapaQWZsZWSXOrWeVkMcgWPlF0fKySi.PbohiyB7Hwn6' 
WHERE username = 'janesmith';