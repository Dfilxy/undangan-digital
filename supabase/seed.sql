insert into public.invitations (slug,title,bride,groom,wedding_date,greeting,venue,template)
values
 ('rizky-amanda','Pernikahan Rizky dan Amanda','Amanda','Rizky','2027-06-12','Dengan sukacita kami mengundang Anda untuk merayakan hari pernikahan kami.','Jakarta','royal-elegance'),
 ('fajar-aulia','Pernikahan Fajar dan Aulia','Aulia','Fajar','2027-07-03','Kami menantikan kehadiran Anda di hari istimewa kami.','Bandung','modern-romance'),
 ('dimas-putri','Pernikahan Dimas dan Putri','Putri','Dimas','2027-08-14','Dengan memohon doa restu, kami mengundang Anda untuk hadir.','Yogyakarta','javanese-heritage')
on conflict (slug) do nothing;
